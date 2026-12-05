-- TBA Office · Vorabzüge für die Muster (05.12.2026, Claude, auf Wunsch von Gari: «Construye la bandeja así»; «me ayudaría
-- de verdad que Dot investigue materiales y que quizá los pueda agregar pero como Vorabzug y si yo los acepto entran los
-- cambios … no quiero hacer tantos filtros entre su trabajo y los cambios porque eso es más trabajo para mí»).
-- Ein Assistent außerhalb des Office (zuerst Dot in ChatGPT, über den Muster-Connector mit dem Login der Person) schlägt
-- Änderungen an der Produktbibliothek und am Herstellerkatalog vor: neue Produkte (als Entwurf), geänderte Felder,
-- Merkmale, erledigte fehlende Angaben, ein auslaufendes Produkt archivieren, einen neuen Listenpreis, neue Firmen und
-- geänderte Firmendaten (nie Kontakte, Adressen oder Notizen). Die Datenbank prüft jeden Vorschlag, merkt sich den Stand
-- vorher und legt ihn der Person als Nachricht ihres Assistenten in den Chat: vorher und nachher, Begründung, Quellen,
-- dazu eine Mitteilung aufs Telefon (höchstens eine am Tag). Erst «Bestätigen» übernimmt, und nur, was sich seither nicht
-- geändert hat (sonst «überholt»). Niemand schreibt direkt in die Tabelle; der Assistent sieht nur seine eigenen
-- Vorschläge, nie Projekte, Personen, Angebote oder Kontakte. Nichts Destruktives: neue Tabelle, Funktionen, Policies.

begin;

create table public.office_muster_vorschlaege (
  id uuid primary key default gen_random_uuid(),
  -- Die Person, mit deren Anmeldung der Assistent arbeitet; ihr gehört der Vorschlag, sie entscheidet.
  user_id uuid not null references auth.users(id) on delete cascade,
  absender text not null check (char_length(absender) between 1 and 40),
  art text not null check (art in ('produkt_neu', 'produkt_aendern', 'listenpreis', 'hersteller_neu', 'hersteller_aendern')),
  produkt_id uuid references public.office_produkte(id) on delete cascade,
  hersteller_id uuid references public.office_hersteller(id) on delete cascade,
  titel text not null check (char_length(titel) between 1 and 200),
  -- Was übernommen wird (geprüft), der Stand vorher derselben Felder (für «überholt»), was die Karte zeigt, und was der
  -- Assistent selbst geschickt hat (nur das bekommt er zurück: in «vorher» und «anzeige» steht Wissen des Büros).
  felder jsonb not null default '{}'::jsonb check (jsonb_typeof(felder) = 'object' and pg_column_size(felder) <= 48000),
  vorher jsonb not null default '{}'::jsonb check (jsonb_typeof(vorher) = 'object' and pg_column_size(vorher) <= 48000),
  anzeige jsonb not null default '{}'::jsonb check (jsonb_typeof(anzeige) = 'object' and pg_column_size(anzeige) <= 24000),
  eingabe jsonb not null default '{}'::jsonb check (jsonb_typeof(eingabe) = 'object' and pg_column_size(eingabe) <= 24000),
  begruendung text not null check (char_length(begruendung) between 1 and 1500),
  quellen jsonb not null check (jsonb_typeof(quellen) = 'array' and jsonb_array_length(quellen) between 1 and 8),
  status text not null default 'offen' check (status in ('offen', 'uebernommen', 'abgelehnt', 'erledigt')),
  erledigt_grund text check (erledigt_grund in ('uebernommen', 'abgelehnt', 'ueberholt', 'gibt_es_schon', 'ziel_fehlt')),
  erledigt_am timestamptz,
  ergebnis_id uuid,
  nachricht_id uuid references public.conversation_messages(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint office_muster_vorschlaege_ziel check (
    (art in ('produkt_aendern', 'listenpreis') and produkt_id is not null)
    or (art = 'hersteller_aendern' and hersteller_id is not null)
    or art in ('produkt_neu', 'hersteller_neu'))
);
create index office_muster_vorschlaege_person on public.office_muster_vorschlaege (user_id, status, created_at desc);
create index office_muster_vorschlaege_produkt on public.office_muster_vorschlaege (produkt_id);
create index office_muster_vorschlaege_hersteller on public.office_muster_vorschlaege (hersteller_id);
create index office_muster_vorschlaege_nachricht on public.office_muster_vorschlaege (nachricht_id);
comment on table public.office_muster_vorschlaege is
  'Vorabzüge eines Assistenten außerhalb des Office für Produktbibliothek und Herstellerkatalog. Schreibt nur office_muster_vorschlaege_einreichen; liest und entscheidet die Person, der der Vorschlag gehört.';

alter table public.office_muster_vorschlaege enable row level security;
create policy office_muster_vorschlaege_lesen on public.office_muster_vorschlaege
  for select to authenticated using (user_id = (select auth.uid()));
-- Alles entziehen, dann nur Lesen geben: so schreibt niemand direkt.
revoke all on public.office_muster_vorschlaege from anon, authenticated;
grant select on public.office_muster_vorschlaege to authenticated;

-- Text aus JSON: getrimmt, ohne Steuerzeichen; leer heißt null.
create or replace function private.office_mv_text(p jsonb)
returns text
language sql
immutable
set search_path = ''
as $$
  select case when p is null or jsonb_typeof(p) <> 'string' then null
              else nullif(btrim(regexp_replace(p #>> '{}', '[\x01-\x08\x0b\x0c\x0e-\x1f\x7f]', '', 'g')), '') end;
$$;
revoke all on function private.office_mv_text(jsonb) from public, anon, authenticated;

-- Ganze Seitenzahl 1…2000 aus JSON, sonst null.
create or replace function private.office_mv_seite(p jsonb)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case when jsonb_typeof(p) = 'number' and (p #>> '{}')::numeric between 1 and 2000
               and (p #>> '{}')::numeric = trunc((p #>> '{}')::numeric) then (p #>> '{}')::integer end;
$$;
revoke all on function private.office_mv_seite(jsonb) from public, anon, authenticated;

-- Einen Vorschlag prüfen: entweder {"fehler": …} (ein Satz, den der Assistent versteht) oder alles für die Zeile.
create or replace function private.office_muster_vorschlag_pruefen(p jsonb)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  c_uuid constant text := '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$';
  c_kat constant text[] := array['bodenbelag','wandbelag','decke','fassade','fenster_tueren','sanitaer','licht','beschlaege','sonstiges'];
  c_einheit constant text[] := array['m²','m','m³','St','psch','kg','t','h'];
  v_art text;
  v_f jsonb;
  v_neu jsonb := '{}'::jsonb;
  v_alt jsonb := '{}'::jsonb;
  v_anz jsonb := '[]'::jsonb;
  v_anz_m jsonb := '[]'::jsonb;
  v_anz_fe jsonb := '[]'::jsonb;
  v_ein jsonb := '{}'::jsonb;
  v_ein_f jsonb := '{}'::jsonb;
  v_ein_m jsonb := '[]'::jsonb;
  v_begr text;
  v_quellen jsonb := '[]'::jsonb;
  v_preis jsonb;
  v_preis_alt jsonb;
  v_titel text;
  q jsonb;
  k text;
  kk text;
  v text;
  v_url text;
  v_qt text;
  v_seite integer;
  v_dok uuid;
  v_pid uuid;
  v_hid uuid;
  v_dup uuid;
  v_hfirma text;
  v_row jsonb;
  v_m jsonb;
  v_m_alt jsonb;
  v_mf text;
  v_mw text;
  v_i integer;
  v_e jsonb;
  v_fe jsonb;
  v_fe_neu jsonb;
  v_n integer;
  v_kats text[];
  v_betrag numeric;
  v_stand date;
begin
  if p is null or jsonb_typeof(p) <> 'object' then return jsonb_build_object('fehler', 'Ein Vorschlag ist ein Objekt.'); end if;
  v_art := p->>'art';
  if v_art is null or v_art not in ('produkt_neu', 'produkt_aendern', 'listenpreis', 'hersteller_neu', 'hersteller_aendern') then
    return jsonb_build_object('fehler', 'Unbekannte Art. Möglich: produkt_neu, produkt_aendern, listenpreis, hersteller_neu, hersteller_aendern.');
  end if;
  v_f := coalesce(p->'felder', '{}'::jsonb);
  if jsonb_typeof(v_f) <> 'object' then return jsonb_build_object('fehler', 'felder ist ein Objekt (Feld: Wert).'); end if;

  -- Begründung und Quellen sind Pflicht: ohne sie kann die Person nicht entscheiden.
  v_begr := private.office_mv_text(p->'begruendung');
  if v_begr is null then return jsonb_build_object('fehler', 'Begründung fehlt.'); end if;
  if char_length(v_begr) > 1500 then return jsonb_build_object('fehler', 'Begründung zu lang (höchstens 1500 Zeichen).'); end if;
  if jsonb_typeof(p->'quellen') is distinct from 'array' or jsonb_array_length(p->'quellen') = 0 then
    return jsonb_build_object('fehler', 'Mindestens eine Quelle: url (https), dokument_id mit seite oder titel.');
  end if;
  if jsonb_array_length(p->'quellen') > 8 then return jsonb_build_object('fehler', 'Höchstens 8 Quellen.'); end if;
  for q in select e from jsonb_array_elements(p->'quellen') e loop
    if jsonb_typeof(q) <> 'object' then return jsonb_build_object('fehler', 'Eine Quelle ist ein Objekt mit url, titel, dokument_id, seite.'); end if;
    v_url := private.office_mv_text(q->'url');
    v_qt := private.office_mv_text(q->'titel');
    if v_url is not null and (v_url !~ '^https://[^[:space:]]+$' or char_length(v_url) > 600) then
      return jsonb_build_object('fehler', 'Quelle: nur https-Adressen bis 600 Zeichen.');
    end if;
    if v_qt is not null and char_length(v_qt) > 200 then return jsonb_build_object('fehler', 'Quelle: Titel höchstens 200 Zeichen.'); end if;
    v_dok := null;
    if q ? 'dokument_id' and q->>'dokument_id' is not null then
      if (q->>'dokument_id') !~ c_uuid or not exists (select 1 from public.office_produkt_dokumente d where d.id = (q->>'dokument_id')::uuid) then
        return jsonb_build_object('fehler', 'Quelle: dieses Dokument gibt es nicht (dokument_id aus read_product).');
      end if;
      v_dok := (q->>'dokument_id')::uuid;
    end if;
    if v_url is null and v_dok is null and v_qt is null then
      return jsonb_build_object('fehler', 'Quelle: url, dokument_id oder titel angeben.');
    end if;
    v_seite := private.office_mv_seite(q->'seite');
    v_quellen := v_quellen || jsonb_build_array(jsonb_strip_nulls(jsonb_build_object('titel', v_qt, 'url', v_url, 'dokument_id', v_dok, 'seite', v_seite)));
  end loop;

  -- Listenpreis (eigener Vorschlag oder mit einem neuen Produkt).
  if p ? 'preis' and p->'preis' is not null and jsonb_typeof(p->'preis') <> 'null' then
    if v_art not in ('listenpreis', 'produkt_neu') then return jsonb_build_object('fehler', 'preis nur bei listenpreis oder produkt_neu.'); end if;
    q := p->'preis';
    if jsonb_typeof(q) <> 'object' or jsonb_typeof(q->'betrag') is distinct from 'number' then
      return jsonb_build_object('fehler', 'preis: {betrag (Zahl, netto), einheit, stand (JJJJ-MM-TT), quelle}.');
    end if;
    v_betrag := round((q->>'betrag')::numeric, 2);
    if v_betrag < 0 or v_betrag >= 1000000000 then return jsonb_build_object('fehler', 'preis: betrag zwischen 0 und 999 999 999.'); end if;
    v := private.office_mv_text(q->'einheit');
    if v is null or not (v = any(c_einheit)) then return jsonb_build_object('fehler', 'preis: einheit eine von m², m, m³, St, psch, kg, t, h.'); end if;
    v_stand := null;
    if private.office_mv_text(q->'stand') is not null then
      if (q->>'stand') !~ '^\d{4}-\d{2}-\d{2}$' then return jsonb_build_object('fehler', 'preis: stand als JJJJ-MM-TT.'); end if;
      begin
        v_stand := (q->>'stand')::date;
      exception when others then
        return jsonb_build_object('fehler', 'preis: stand ist kein Datum.');
      end;
      if v_stand < date '2000-01-01' or v_stand > current_date + 366 then return jsonb_build_object('fehler', 'preis: stand liegt außerhalb 2000 bis nächstes Jahr.'); end if;
    end if;
    v_qt := private.office_mv_text(q->'quelle');
    if v_qt is null or char_length(v_qt) > 300 then return jsonb_build_object('fehler', 'preis: quelle (Preisliste, Seite oder URL) bis 300 Zeichen ist Pflicht.'); end if;
    v_mf := private.office_mv_text(q->'kg');
    if v_mf is not null and v_mf !~ '^[1-8][0-9][0-9]$' then return jsonb_build_object('fehler', 'preis: kg als dreistellige Kostengruppe (z. B. 352).'); end if;
    v_preis := jsonb_strip_nulls(jsonb_build_object('betrag', v_betrag, 'einheit', v, 'stand', v_stand, 'quelle', v_qt, 'kg', v_mf));
  end if;

  if v_art in ('produkt_neu', 'produkt_aendern') then
    if v_art = 'produkt_aendern' then
      if coalesce(p->>'produkt_id', '') !~ c_uuid then return jsonb_build_object('fehler', 'produkt_id fehlt (aus search_products oder read_product).'); end if;
      v_pid := (p->>'produkt_id')::uuid;
      select to_jsonb(x) into v_row from public.office_produkte x where x.id = v_pid and not x.archiviert;
      if v_row is null then return jsonb_build_object('fehler', 'Dieses Produkt gibt es nicht (oder es ist archiviert).'); end if;
      v_titel := v_row->>'name';
    end if;
    for k in select jsonb_object_keys(v_f) loop
      if k not in ('typ', 'kategorie', 'name', 'hersteller', 'hersteller_id', 'serie', 'familie', 'beschreibung', 'farbe', 'quelle_url') then
        return jsonb_build_object('fehler', 'Feld nicht erlaubt: ' || left(k, 40)
          || '. Erlaubt: typ, kategorie, name, hersteller, hersteller_id, serie, familie, beschreibung, farbe, quelle_url; dazu merkmale, fehlend_erledigt, archivieren. Status und Prüfung bleiben beim Büro.');
      end if;
      v := private.office_mv_text(v_f->k);
      if v is null then return jsonb_build_object('fehler', 'Feld ' || k || ': Text erwartet (leeren geht nicht).'); end if;
      if k = 'typ' and v not in ('produkt', 'leistung') then return jsonb_build_object('fehler', 'typ: produkt oder leistung.'); end if;
      if k = 'kategorie' and not (v = any(c_kat)) then
        return jsonb_build_object('fehler', 'kategorie: eine von ' || array_to_string(c_kat, ', ') || '.');
      end if;
      if k = 'name' and char_length(v) > 200 then return jsonb_build_object('fehler', 'name höchstens 200 Zeichen.'); end if;
      if k in ('hersteller', 'serie', 'familie') and char_length(v) > 160 then return jsonb_build_object('fehler', k || ' höchstens 160 Zeichen.'); end if;
      if k = 'beschreibung' and char_length(v) > 4000 then return jsonb_build_object('fehler', 'beschreibung höchstens 4000 Zeichen.'); end if;
      if k = 'farbe' and v !~ '^#[0-9a-fA-F]{6}$' then return jsonb_build_object('fehler', 'farbe als #rrggbb.'); end if;
      if k = 'quelle_url' and (v !~ '^https://[^[:space:]]+$' or char_length(v) > 600) then
        return jsonb_build_object('fehler', 'quelle_url: https-Adresse bis 600 Zeichen.');
      end if;
      if k = 'hersteller_id' then
        if v !~ c_uuid or not exists (select 1 from public.office_hersteller h where h.id = v::uuid and not h.archiviert) then
          return jsonb_build_object('fehler', 'hersteller_id: diese Firma gibt es im Katalog nicht (search_manufacturers).');
        end if;
        v := lower(v);
      end if;
      v_ein_f := v_ein_f || jsonb_build_object(k, v);
      if v_art = 'produkt_aendern' then
        if (v_row->k) is distinct from to_jsonb(v) then
          v_neu := v_neu || jsonb_build_object(k, v);
          v_alt := v_alt || jsonb_build_object(k, v_row->k);
          v_anz := v_anz || jsonb_build_array(jsonb_build_object('feld', k,
            'alt', case when k = 'hersteller_id' then (select to_jsonb(h.firma) from public.office_hersteller h where h.id = (v_row->>'hersteller_id')::uuid) else v_row->k end,
            'neu', case when k = 'hersteller_id' then (select to_jsonb(h.firma) from public.office_hersteller h where h.id = v::uuid) else to_jsonb(v) end));
        end if;
      else
        v_neu := v_neu || jsonb_build_object(k, v);
        v_anz := v_anz || jsonb_build_array(jsonb_build_object('feld', k,
          'neu', case when k = 'hersteller_id' then (select to_jsonb(h.firma) from public.office_hersteller h where h.id = v::uuid) else to_jsonb(v) end));
      end if;
    end loop;

    if v_art = 'produkt_neu' then
      if v_neu->>'name' is null or v_neu->>'kategorie' is null then return jsonb_build_object('fehler', 'Ein neues Produkt braucht name und kategorie.'); end if;
      v_titel := v_neu->>'name';
      if v_neu ? 'hersteller_id' then select h.firma into v_hfirma from public.office_hersteller h where h.id = (v_neu->>'hersteller_id')::uuid; end if;
      select x.id into v_pid from public.office_produkte x left join public.office_hersteller h on h.id = x.hersteller_id
       where not x.archiviert and lower(btrim(x.name)) = lower(v_titel)
         and lower(btrim(coalesce(h.firma, x.hersteller, ''))) = lower(btrim(coalesce(v_hfirma, v_neu->>'hersteller', '')))
       limit 1;
      if v_pid is not null then
        return jsonb_build_object('fehler', 'Dieses Produkt gibt es schon (produkt_id ' || v_pid || '); dafür produkt_aendern.');
      end if;
    end if;

    -- Merkmale: je Eintrag ergänzen oder (gleiches Feld) ersetzen; die übrigen bleiben, wie sie sind.
    if p ? 'merkmale' and jsonb_typeof(p->'merkmale') <> 'null' then
      if jsonb_typeof(p->'merkmale') <> 'array' or jsonb_array_length(p->'merkmale') not between 1 and 40 then
        return jsonb_build_object('fehler', 'merkmale: Liste mit 1 bis 40 Einträgen {feld, wert, seite, dokument_id}.');
      end if;
      v_m := case when v_art = 'produkt_aendern' then coalesce(v_row->'merkmale', '[]'::jsonb) else '[]'::jsonb end;
      v_m_alt := v_m;
      for q in select e from jsonb_array_elements(p->'merkmale') e loop
        v_mf := private.office_mv_text(q->'feld');
        v_mw := private.office_mv_text(q->'wert');
        if v_mf is null or v_mw is null or char_length(v_mf) > 120 or char_length(v_mw) > 600 then
          return jsonb_build_object('fehler', 'merkmale: je Eintrag feld (bis 120) und wert (bis 600 Zeichen).');
        end if;
        v_seite := private.office_mv_seite(q->'seite');
        v_dok := null;
        if q->>'dokument_id' is not null then
          if v_art <> 'produkt_aendern' or (q->>'dokument_id') !~ c_uuid
             or not exists (select 1 from public.office_produkt_dokumente d where d.id = (q->>'dokument_id')::uuid and d.produkt_id = v_pid) then
            return jsonb_build_object('fehler', 'merkmale: dokument_id nur von einem Dokument dieses Produkts.');
          end if;
          v_dok := (q->>'dokument_id')::uuid;
        end if;
        v_e := jsonb_strip_nulls(jsonb_build_object('feld', v_mf, 'wert', v_mw, 'seite', v_seite, 'dokument_id', v_dok));
        v_ein_m := v_ein_m || jsonb_build_array(v_e);
        v_i := null;
        select (x.o - 1)::integer into v_i from jsonb_array_elements(v_m) with ordinality as x(e, o)
         where jsonb_typeof(x.e) = 'object' and lower(btrim(x.e->>'feld')) = lower(v_mf) limit 1;
        if v_i is null then
          v_m := v_m || jsonb_build_array(v_e);
          v_anz_m := v_anz_m || jsonb_build_array(jsonb_strip_nulls(jsonb_build_object('feld', v_mf, 'neu', v_mw, 'seite', v_seite)));
        elsif (v_m->v_i->>'wert') is distinct from v_mw or (v_m->v_i->'seite') is distinct from to_jsonb(v_seite)
              or (v_dok is not null and (v_m->v_i->>'dokument_id') is distinct from v_dok::text) then
          -- Das Feld behält die Schreibweise des Büros.
          v_anz_m := v_anz_m || jsonb_build_array(jsonb_strip_nulls(jsonb_build_object('feld', v_m->v_i->>'feld', 'alt', v_m->v_i->>'wert', 'neu', v_mw, 'seite', v_seite)));
          v_m := jsonb_set(v_m, array[v_i::text], v_e || jsonb_build_object('feld', v_m->v_i->>'feld'));
        end if;
      end loop;
      if pg_column_size(v_m) > 32000 then return jsonb_build_object('fehler', 'merkmale: zusammen zu groß.'); end if;
      v_ein := v_ein || jsonb_build_object('merkmale', v_ein_m);
      if v_m is distinct from v_m_alt then
        v_neu := v_neu || jsonb_build_object('merkmale', v_m);
        if v_art = 'produkt_aendern' then v_alt := v_alt || jsonb_build_object('merkmale', v_m_alt); end if;
      end if;
    end if;

    -- Fehlende Angaben: bei einem neuen Produkt die Liste, bei einem bestehenden die erledigten streichen.
    if p ? 'fehlend' and jsonb_typeof(p->'fehlend') <> 'null' then
      if v_art <> 'produkt_neu' then return jsonb_build_object('fehler', 'fehlend nur bei produkt_neu; bei produkt_aendern fehlend_erledigt.'); end if;
      if jsonb_typeof(p->'fehlend') <> 'array' or jsonb_array_length(p->'fehlend') > 40 then return jsonb_build_object('fehler', 'fehlend: Liste bis 40 Angaben.'); end if;
      v_fe := '[]'::jsonb;
      for q in select e from jsonb_array_elements(p->'fehlend') e loop
        v := private.office_mv_text(q);
        if v is null or char_length(v) > 160 then return jsonb_build_object('fehler', 'fehlend: je Angabe Text bis 160 Zeichen.'); end if;
        v_fe := v_fe || to_jsonb(v);
      end loop;
      v_neu := v_neu || jsonb_build_object('fehlend', v_fe);
      v_ein := v_ein || jsonb_build_object('fehlend', v_fe);
    end if;
    if p ? 'fehlend_erledigt' and jsonb_typeof(p->'fehlend_erledigt') <> 'null' then
      if v_art <> 'produkt_aendern' then return jsonb_build_object('fehler', 'fehlend_erledigt nur bei produkt_aendern.'); end if;
      if jsonb_typeof(p->'fehlend_erledigt') <> 'array' or jsonb_array_length(p->'fehlend_erledigt') not between 1 and 40 then
        return jsonb_build_object('fehler', 'fehlend_erledigt: Liste der Angaben, die jetzt bekannt sind.');
      end if;
      v_fe := coalesce(v_row->'fehlend', '[]'::jsonb);
      v_fe_neu := v_fe;
      for q in select e from jsonb_array_elements(p->'fehlend_erledigt') e loop
        v := private.office_mv_text(q);
        if v is null then return jsonb_build_object('fehler', 'fehlend_erledigt: je Angabe ein Text.'); end if;
        select count(*) into v_n from jsonb_array_elements(v_fe_neu) x where lower(btrim(x #>> '{}')) = lower(v);
        if v_n = 0 then return jsonb_build_object('fehler', 'fehlend_erledigt: «' || left(v, 80) || '» steht nicht unter den fehlenden Angaben.'); end if;
        select coalesce(jsonb_agg(x.e order by x.o), '[]'::jsonb) into v_fe_neu
          from jsonb_array_elements(v_fe_neu) with ordinality as x(e, o) where lower(btrim(x.e #>> '{}')) <> lower(v);
        v_anz_fe := v_anz_fe || to_jsonb(v);
      end loop;
      v_neu := v_neu || jsonb_build_object('fehlend', v_fe_neu);
      v_alt := v_alt || jsonb_build_object('fehlend', v_fe);
      v_ein := v_ein || jsonb_build_object('fehlend_erledigt', v_anz_fe);
    end if;

    -- Ein auslaufendes Produkt aus der Bibliothek nehmen (archivieren; nichts wird gelöscht).
    if (p->>'archivieren') = 'true' then
      if v_art <> 'produkt_aendern' then return jsonb_build_object('fehler', 'archivieren nur bei produkt_aendern.'); end if;
      v_neu := v_neu || '{"archiviert": true}'::jsonb;
      v_alt := v_alt || '{"archiviert": false}'::jsonb;
      v_ein := v_ein || '{"archivieren": true}'::jsonb;
    end if;

    if v_art = 'produkt_neu' and v_preis is not null then
      v_neu := v_neu || jsonb_build_object('preis', v_preis);
      v_ein := v_ein || jsonb_build_object('preis', v_preis);
    end if;
    if v_neu = '{}'::jsonb then return jsonb_build_object('fehler', 'Keine Änderung gegenüber dem Stand im Office.'); end if;

  elsif v_art = 'listenpreis' then
    if coalesce(p->>'produkt_id', '') !~ c_uuid then return jsonb_build_object('fehler', 'produkt_id fehlt (aus search_products oder read_product).'); end if;
    v_pid := (p->>'produkt_id')::uuid;
    select x.name into v_titel from public.office_produkte x where x.id = v_pid and not x.archiviert;
    if v_titel is null then return jsonb_build_object('fehler', 'Dieses Produkt gibt es nicht (oder es ist archiviert).'); end if;
    if v_preis is null then return jsonb_build_object('fehler', 'preis fehlt: {betrag, einheit, stand, quelle}.'); end if;
    if exists (select 1 from public.office_produkt_preise x where x.produkt_id = v_pid and x.art = 'listenpreis_material' and x.projekt_id is null
                and x.betrag = (v_preis->>'betrag')::numeric and x.einheit = v_preis->>'einheit'
                and x.stand is not distinct from (v_preis->>'stand')::date) then
      return jsonb_build_object('fehler', 'Diesen Listenpreis gibt es schon.');
    end if;
    select jsonb_strip_nulls(jsonb_build_object('betrag', x.betrag, 'einheit', x.einheit, 'stand', x.stand, 'quelle', x.quelle)) into v_preis_alt
      from public.office_produkt_preise x
     where x.produkt_id = v_pid and x.art = 'listenpreis_material' and x.projekt_id is null and x.projekt_bezeichnung is null
     order by x.stand desc nulls last, x.created_at desc limit 1;
    v_neu := jsonb_build_object('preis', v_preis);
    v_ein := v_ein || jsonb_build_object('preis', v_preis);

  else
    -- Herstellerkatalog: Firma, Typ, Angebot, Kategorien, Website. Nie Ansprechpartner, Adresse, Telefon, E-Mail, Notiz.
    if v_art = 'hersteller_aendern' then
      if coalesce(p->>'hersteller_id', '') !~ c_uuid then return jsonb_build_object('fehler', 'hersteller_id fehlt (aus search_manufacturers).'); end if;
      v_hid := (p->>'hersteller_id')::uuid;
      select to_jsonb(x) into v_row from public.office_hersteller x where x.id = v_hid and not x.archiviert;
      if v_row is null then return jsonb_build_object('fehler', 'Diese Firma gibt es nicht (oder sie ist archiviert).'); end if;
      v_titel := v_row->>'firma';
    end if;
    for k in select jsonb_object_keys(v_f) loop
      kk := case k when 'angebot' then 'produkte' else k end;
      if kk not in ('firma', 'typ', 'produkte', 'kategorien', 'website') then
        return jsonb_build_object('fehler', 'Feld nicht erlaubt: ' || left(k, 40)
          || '. Erlaubt: firma, typ, angebot, kategorien, website. Kontakte, Adressen und Notizen pflegt das Büro.');
      end if;
      if kk = 'kategorien' then
        if jsonb_typeof(v_f->k) <> 'array' then return jsonb_build_object('fehler', 'kategorien: Liste.'); end if;
        select coalesce(array_agg(distinct x order by x), '{}'::text[]) into v_kats from jsonb_array_elements_text(v_f->k) x;
        if not (v_kats <@ c_kat) or cardinality(v_kats) = 0 then
          return jsonb_build_object('fehler', 'kategorien: aus ' || array_to_string(c_kat, ', ') || '.');
        end if;
        v_ein_f := v_ein_f || jsonb_build_object('kategorien', to_jsonb(v_kats));
        if v_art = 'hersteller_aendern' then
          if (select coalesce(array_agg(distinct x order by x), '{}'::text[]) from jsonb_array_elements_text(coalesce(v_row->'kategorien', '[]'::jsonb)) x) is distinct from v_kats then
            v_neu := v_neu || jsonb_build_object('kategorien', to_jsonb(v_kats));
            v_alt := v_alt || jsonb_build_object('kategorien', v_row->'kategorien');
            v_anz := v_anz || jsonb_build_array(jsonb_build_object('feld', 'kategorien', 'alt', v_row->'kategorien', 'neu', to_jsonb(v_kats)));
          end if;
        else
          v_neu := v_neu || jsonb_build_object('kategorien', to_jsonb(v_kats));
          v_anz := v_anz || jsonb_build_array(jsonb_build_object('feld', 'kategorien', 'neu', to_jsonb(v_kats)));
        end if;
        continue;
      end if;
      v := private.office_mv_text(v_f->k);
      if v is null then return jsonb_build_object('fehler', 'Feld ' || k || ': Text erwartet (leeren geht nicht).'); end if;
      if kk = 'firma' and char_length(v) > 200 then return jsonb_build_object('fehler', 'firma höchstens 200 Zeichen.'); end if;
      if kk = 'typ' and v not in ('hersteller', 'systemhersteller', 'ausfuehrender', 'vertrieb', 'verband') then
        return jsonb_build_object('fehler', 'typ: hersteller, systemhersteller, ausfuehrender, vertrieb oder verband.');
      end if;
      if kk = 'produkte' and char_length(v) > 1000 then return jsonb_build_object('fehler', 'angebot höchstens 1000 Zeichen.'); end if;
      if kk = 'website' and (v !~ '^https://[^[:space:]]+$' or char_length(v) > 300) then return jsonb_build_object('fehler', 'website: https-Adresse bis 300 Zeichen.'); end if;
      v_ein_f := v_ein_f || jsonb_build_object(k, v);
      if v_art = 'hersteller_aendern' then
        if (v_row->kk) is distinct from to_jsonb(v) then
          v_neu := v_neu || jsonb_build_object(kk, v);
          v_alt := v_alt || jsonb_build_object(kk, v_row->kk);
          v_anz := v_anz || jsonb_build_array(jsonb_build_object('feld', kk, 'alt', v_row->kk, 'neu', to_jsonb(v)));
        end if;
      else
        v_neu := v_neu || jsonb_build_object(kk, v);
        v_anz := v_anz || jsonb_build_array(jsonb_build_object('feld', kk, 'neu', to_jsonb(v)));
      end if;
    end loop;
    if v_art = 'hersteller_neu' then
      if v_neu->>'firma' is null then return jsonb_build_object('fehler', 'Eine neue Firma braucht firma.'); end if;
      v_titel := v_neu->>'firma';
    end if;
    if v_neu ? 'firma' then
      select x.id into v_dup from public.office_hersteller x
       where not x.archiviert and lower(btrim(x.firma)) = lower(v_neu->>'firma') and x.id is distinct from v_hid limit 1;
      if v_dup is not null then
        return jsonb_build_object('fehler', 'Diese Firma gibt es schon (hersteller_id ' || v_dup || '); dafür hersteller_aendern.');
      end if;
    end if;
    if v_neu = '{}'::jsonb then return jsonb_build_object('fehler', 'Keine Änderung gegenüber dem Stand im Office.'); end if;
  end if;

  v_ein := v_ein || jsonb_build_object('art', v_art, 'begruendung', v_begr, 'quellen', v_quellen)
         || case when v_ein_f <> '{}'::jsonb then jsonb_build_object('felder', v_ein_f) else '{}'::jsonb end
         || case when v_pid is not null and v_art <> 'produkt_neu' then jsonb_build_object('produkt_id', v_pid) else '{}'::jsonb end
         || case when v_art = 'hersteller_aendern' then jsonb_build_object('hersteller_id', v_hid) else '{}'::jsonb end;
  return jsonb_build_object(
    'art', v_art,
    'produkt_id', case when v_art in ('produkt_aendern', 'listenpreis') then v_pid end,
    'hersteller_id', case when v_art = 'hersteller_aendern' then v_hid end,
    'titel', left(coalesce(v_titel, 'Eintrag'), 200),
    'felder', v_neu, 'vorher', v_alt,
    'anzeige', jsonb_strip_nulls(jsonb_build_object('felder', v_anz,
      'merkmale', case when jsonb_array_length(v_anz_m) > 0 then v_anz_m end,
      'fehlend_erledigt', case when jsonb_array_length(v_anz_fe) > 0 then v_anz_fe end,
      'archivieren', case when (p->>'archivieren') = 'true' then true end,
      'preis', v_preis, 'preis_vorher', v_preis_alt)),
    'eingabe', v_ein, 'begruendung', v_begr, 'quellen', v_quellen);
end
$$;
revoke all on function private.office_muster_vorschlag_pruefen(jsonb) from public, anon, authenticated;

-- Einreichen (der Assistent über den Muster-Connector, mit der Anmeldung der Person): je Aufruf bis 20 Vorschläge, höchstens
-- 100 offen. Was durchkommt, liegt als ein Vorabzug im Chat der Person; was nicht, kommt mit Grund zurück. Der Text der
-- Nachricht ist fest (kein Freitext des Assistenten); Absender, Titel, Begründung und Quellen stehen nur im Vorschlag.
create or replace function public.office_muster_vorschlaege_einreichen(p_vorschlaege jsonb, p_absender text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_absender text;
  v_offen integer;
  v_nr integer := 0;
  x jsonb;
  v jsonb;
  v_id uuid;
  v_ids uuid[] := '{}';
  v_ok jsonb := '[]'::jsonb;
  v_nicht jsonb := '[]'::jsonb;
  v_punkte jsonb := '[]'::jsonb;
  v_p integer := 0;
  v_h integer := 0;
  v_n integer;
  v_conv uuid;
  v_mid uuid;
  v_name text;
  v_text text;
  v_bereich text;
  v_wann timestamptz;
begin
  if v_uid is null then raise exception 'nicht_angemeldet' using errcode = '42501'; end if;
  if not exists (select 1 from public.office_members m where m.user_id = v_uid and m.is_active and not m.must_change_password) then
    raise exception 'kein_zugriff' using errcode = '42501';
  end if;
  if jsonb_typeof(p_vorschlaege) is distinct from 'array' or jsonb_array_length(p_vorschlaege) not between 1 and 20 then
    raise exception 'ungueltig' using errcode = '22023';
  end if;
  -- Absender nur als Name (Buchstaben, Ziffern, Leerzeichen, Punkt, Bindestrich).
  v_absender := left(coalesce(nullif(btrim(regexp_replace(coalesce(p_absender, ''), '[^[:alnum:] .-]', '', 'g')), ''), 'Assistent'), 40);
  select count(*) into v_offen from public.office_muster_vorschlaege o where o.user_id = v_uid and o.status = 'offen';
  for x in select e from jsonb_array_elements(p_vorschlaege) e loop
    v_nr := v_nr + 1;
    if v_offen >= 100 then
      v_nicht := v_nicht || jsonb_build_array(jsonb_build_object('nr', v_nr, 'grund', 'Schon 100 offene Vorabzüge; erst entscheiden lassen.'));
      continue;
    end if;
    v := private.office_muster_vorschlag_pruefen(x);
    if v ? 'fehler' then
      v_nicht := v_nicht || jsonb_build_array(jsonb_build_object('nr', v_nr, 'grund', v->>'fehler'));
      continue;
    end if;
    if exists (select 1 from public.office_muster_vorschlaege o where o.user_id = v_uid and o.status = 'offen' and o.art = v->>'art'
                and o.produkt_id is not distinct from (v->>'produkt_id')::uuid and o.hersteller_id is not distinct from (v->>'hersteller_id')::uuid
                and o.felder = v->'felder') then
      v_nicht := v_nicht || jsonb_build_array(jsonb_build_object('nr', v_nr, 'grund', 'Derselbe Vorschlag wartet schon auf eine Entscheidung.'));
      continue;
    end if;
    insert into public.office_muster_vorschlaege (user_id, absender, art, produkt_id, hersteller_id, titel, felder, vorher, anzeige, eingabe, begruendung, quellen)
    values (v_uid, v_absender, v->>'art', (v->>'produkt_id')::uuid, (v->>'hersteller_id')::uuid, v->>'titel', v->'felder', v->'vorher',
            v->'anzeige', v->'eingabe', v->>'begruendung', v->'quellen')
    returning id into v_id;
    v_offen := v_offen + 1;
    v_ids := array_append(v_ids, v_id);
    v_ok := v_ok || jsonb_build_array(jsonb_build_object('nr', v_nr, 'id', v_id, 'art', v->>'art'));
    v_punkte := v_punkte || jsonb_build_array(jsonb_build_object('id', v_id, 'art', v->>'art', 'titel', v->>'titel',
      'produkt_id', v->'produkt_id', 'hersteller_id', v->'hersteller_id', 'anzeige', v->'anzeige', 'begruendung', v->>'begruendung', 'quellen', v->'quellen'));
    if v->>'art' like 'hersteller%' then v_h := v_h + 1; else v_p := v_p + 1; end if;
  end loop;

  v_n := coalesce(cardinality(v_ids), 0);
  if v_n > 0 then
    v_name := coalesce(nullif(private.office_assistent_name(v_uid), ''), 'KI-Assistent');
    select c.id into v_conv from public.conversations c
     where c.user_id = v_uid and c.app_scope = 'isabella' order by c.updated_at desc limit 1;
    if v_conv is null then
      insert into public.conversations (user_id, app_scope, origin_kind, origin_anchor, title, mode, metadata)
      values (v_uid, 'isabella', 'global', jsonb_build_object('type', 'assistant', 'id', 'isabella', 'label', v_name),
              v_name, 'memory', '{"app":"romy"}'::jsonb)
      returning id into v_conv;
    end if;
    v_bereich := case when v_p > 0 and v_h > 0 then 'die Produktbibliothek und den Herstellerkatalog'
                      when v_p > 0 then 'die Produktbibliothek' else 'den Herstellerkatalog' end;
    v_text := 'Ein Vorabzug für ' || v_bereich || ' ist da: ' || case when v_n = 1 then 'eine Änderung' else v_n || ' Änderungen' end
           || ', vorgeschlagen über den Muster-Connector. Unter «Vorschlag prüfen» siehst du vorher und nachher, die Begründung und die Quellen. '
           || 'Übernommen wird erst, wenn du bestätigst; was sich inzwischen geändert hat, bleibt, wie es ist.';
    -- Kanonisch (Fassung 1, global), damit der Assistent die Nachricht im Verlauf sieht, wenn die Person dazu fragt;
    -- Herkunft «system»: den Text schreibt die Datenbank, nicht ein Modell.
    insert into public.conversation_messages (user_id, conversation_id, role, content, provisional, metadata, client_key,
      exposure_scope_version, exposure_scope_kind, exposure_scope_ref, exposure_scope_key, provenance_class)
    values (v_uid, v_conv, 'assistant', v_text, false,
            jsonb_build_object('source', 'muster_vorschlag',
              'review_proposals', jsonb_build_array(jsonb_build_object('kind', 'muster_vorschlag', 'action', 'update',
                'request_id', gen_random_uuid(), 'absender', v_absender, 'ids', to_jsonb(v_ids), 'punkte', v_punkte))),
            'muster-vorschlag:' || v_uid::text || ':' || gen_random_uuid()::text,
            1, 'global', null, 'global', 'system')
    returning id into v_mid;
    update public.conversations set updated_at = now() where id = v_conv;
    update public.office_muster_vorschlaege set nachricht_id = v_mid where id = any(v_ids);
    -- Höchstens eine Mitteilung am Tag (nur mit Gerät, zu ihren Zeiten); sie hält nie den Vorschlag auf.
    begin
      if private.office_push_hat_ziel(v_uid) then
        v_wann := private.office_push_zeitpunkt(v_uid, now());
        insert into public.office_push_nachrichten (user_id, art, titel, text, quelle_id, dedupe, naechster_versuch, gueltig_bis)
        values (v_uid, 'hinweis', left(v_name, 80),
                left('Ein Vorabzug für ' || v_bereich || ' wartet: ' || case when v_n = 1 then 'eine Änderung' else v_n || ' Änderungen' end
                     || ' zum Prüfen. Vorher und nachher stehen im Chat.', 600),
                v_mid, 'mvorschlag:' || v_uid::text || ':' || to_char(now() at time zone 'Europe/Berlin', 'YYYY-MM-DD'),
                v_wann, v_wann + interval '24 hours')
        on conflict (dedupe) do nothing;
      end if;
    exception when others then
      raise warning 'office_muster_vorschlaege_einreichen: %', sqlerrm;
    end;
  end if;
  return jsonb_build_object('eingereicht', v_ok, 'nicht_eingereicht', v_nicht, 'im_chat', v_n > 0);
end
$$;
revoke all on function public.office_muster_vorschlaege_einreichen(jsonb, text) from public, anon;
grant execute on function public.office_muster_vorschlaege_einreichen(jsonb, text) to authenticated;

-- Ist über alle Vorschläge einer Nachricht entschieden, zeigt sie das auch nach dem Neuladen und auf jedem Gerät:
-- übernommen, wenn etwas übernommen wurde; verworfen, wenn abgelehnt; sonst überholt.
create or replace function private.office_muster_vorschlag_nachricht_abschliessen(p_nachrichten uuid[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_ueber integer;
  v_ab integer;
begin
  for v_id in select distinct x from unnest(coalesce(p_nachrichten, '{}'::uuid[])) as x where x is not null loop
    continue when exists (select 1 from public.office_muster_vorschlaege a where a.nachricht_id = v_id and a.status = 'offen');
    select count(*) filter (where a.status = 'uebernommen'), count(*) filter (where a.status = 'abgelehnt') into v_ueber, v_ab
      from public.office_muster_vorschlaege a where a.nachricht_id = v_id;
    update public.conversation_messages m
       set metadata = m.metadata || jsonb_build_object('review_state',
             case when v_ueber > 0 then 'applied_verified' when v_ab > 0 then 'rejected' else 'superseded' end)
     where m.id = v_id and m.role = 'assistant' and m.metadata->>'source' = 'muster_vorschlag' and not (m.metadata ? 'review_state');
  end loop;
end
$$;
revoke all on function private.office_muster_vorschlag_nachricht_abschliessen(uuid[]) from public, anon, authenticated;

-- Übernehmen: nur die Person, der der Vorschlag gehört (aktives Mitglied, wie beim Anlegen von Hand). Übernommen wird nur,
-- was seit dem Vorschlag unverändert ist; sonst bleibt der Eintrag, wie er ist («ueberholt»). Neue Produkte als Entwurf.
create or replace function public.office_muster_vorschlaege_uebernehmen(p_ids uuid[])
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  r public.office_muster_vorschlaege;
  v_f jsonb;
  v_jetzt jsonb;
  v_grund text;
  v_neu uuid;
  v_hfirma text;
  v_ok integer := 0;
  v_ueberholt integer := 0;
  v_doppelt integer := 0;
  v_fehlt integer := 0;
  v_ergebnisse jsonb := '[]'::jsonb;
  v_nachrichten uuid[] := '{}';
begin
  if v_uid is null then raise exception 'nicht_angemeldet' using errcode = '42501'; end if;
  if not exists (select 1 from public.office_members m where m.user_id = v_uid and m.is_active and not m.must_change_password) then
    raise exception 'kein_zugriff' using errcode = '42501';
  end if;
  if coalesce(cardinality(p_ids), 0) = 0 or cardinality(p_ids) > 100 then raise exception 'ungueltig' using errcode = '22023'; end if;
  for r in select a.* from public.office_muster_vorschlaege a
            where a.id = any(p_ids) and a.status = 'offen' order by a.created_at, a.id for update of a loop
    if r.user_id <> v_uid then raise exception 'kein_zugriff' using errcode = '42501'; end if;
    v_f := r.felder;
    v_grund := null;
    v_neu := null;
    if r.art = 'produkt_aendern' then
      select to_jsonb(x) into v_jetzt from public.office_produkte x where x.id = r.produkt_id for update;
      if v_jetzt is null or (v_jetzt->>'archiviert')::boolean then
        v_grund := 'ziel_fehlt';
      elsif exists (select 1 from jsonb_object_keys(r.vorher) k where (v_jetzt->k) is distinct from (r.vorher->k)) then
        v_grund := 'ueberholt';
      else
        update public.office_produkte x set
          typ = case when v_f ? 'typ' then v_f->>'typ' else x.typ end,
          kategorie = case when v_f ? 'kategorie' then v_f->>'kategorie' else x.kategorie end,
          name = case when v_f ? 'name' then v_f->>'name' else x.name end,
          hersteller = case when v_f ? 'hersteller' then v_f->>'hersteller' else x.hersteller end,
          hersteller_id = case when v_f ? 'hersteller_id' then (v_f->>'hersteller_id')::uuid else x.hersteller_id end,
          serie = case when v_f ? 'serie' then v_f->>'serie' else x.serie end,
          familie = case when v_f ? 'familie' then v_f->>'familie' else x.familie end,
          beschreibung = case when v_f ? 'beschreibung' then v_f->>'beschreibung' else x.beschreibung end,
          farbe = case when v_f ? 'farbe' then v_f->>'farbe' else x.farbe end,
          quelle_url = case when v_f ? 'quelle_url' then v_f->>'quelle_url' else x.quelle_url end,
          merkmale = case when v_f ? 'merkmale' then v_f->'merkmale' else x.merkmale end,
          fehlend = case when v_f ? 'fehlend' then v_f->'fehlend' else x.fehlend end,
          archiviert = case when v_f ? 'archiviert' then (v_f->>'archiviert')::boolean else x.archiviert end
         where x.id = r.produkt_id;
        v_grund := 'uebernommen';
        v_neu := r.produkt_id;
      end if;
    elsif r.art = 'produkt_neu' then
      v_hfirma := null;
      if v_f ? 'hersteller_id' then
        select h.firma into v_hfirma from public.office_hersteller h where h.id = (v_f->>'hersteller_id')::uuid and not h.archiviert;
      end if;
      if v_f ? 'hersteller_id' and v_hfirma is null then
        v_grund := 'ziel_fehlt';
      elsif exists (select 1 from public.office_produkte x left join public.office_hersteller h on h.id = x.hersteller_id
                     where not x.archiviert and lower(btrim(x.name)) = lower(btrim(v_f->>'name'))
                       and lower(btrim(coalesce(h.firma, x.hersteller, ''))) = lower(btrim(coalesce(v_hfirma, v_f->>'hersteller', '')))) then
        v_grund := 'gibt_es_schon';
      else
        insert into public.office_produkte (typ, kategorie, name, hersteller, hersteller_id, serie, familie, beschreibung, merkmale, fehlend,
                                            farbe, quelle_url, status, created_by)
        values (coalesce(v_f->>'typ', 'produkt'), v_f->>'kategorie', v_f->>'name', coalesce(v_f->>'hersteller', v_hfirma),
                (v_f->>'hersteller_id')::uuid, v_f->>'serie', v_f->>'familie', v_f->>'beschreibung', coalesce(v_f->'merkmale', '[]'::jsonb),
                coalesce(v_f->'fehlend', '[]'::jsonb), v_f->>'farbe', v_f->>'quelle_url', 'entwurf', v_uid)
        returning id into v_neu;
        if v_f ? 'preis' then
          insert into public.office_produkt_preise (produkt_id, art, betrag, einheit, stand, quelle, kg, created_by)
          values (v_neu, 'listenpreis_material', (v_f->'preis'->>'betrag')::numeric, v_f->'preis'->>'einheit', (v_f->'preis'->>'stand')::date,
                  v_f->'preis'->>'quelle', v_f->'preis'->>'kg', v_uid);
        end if;
        v_grund := 'uebernommen';
      end if;
    elsif r.art = 'listenpreis' then
      if not exists (select 1 from public.office_produkte x where x.id = r.produkt_id and not x.archiviert) then
        v_grund := 'ziel_fehlt';
      elsif exists (select 1 from public.office_produkt_preise x where x.produkt_id = r.produkt_id and x.art = 'listenpreis_material' and x.projekt_id is null
                     and x.betrag = (v_f->'preis'->>'betrag')::numeric and x.einheit = v_f->'preis'->>'einheit'
                     and x.stand is not distinct from (v_f->'preis'->>'stand')::date) then
        v_grund := 'gibt_es_schon';
      else
        insert into public.office_produkt_preise (produkt_id, art, betrag, einheit, stand, quelle, kg, created_by)
        values (r.produkt_id, 'listenpreis_material', (v_f->'preis'->>'betrag')::numeric, v_f->'preis'->>'einheit', (v_f->'preis'->>'stand')::date,
                v_f->'preis'->>'quelle', v_f->'preis'->>'kg', v_uid)
        returning id into v_neu;
        v_grund := 'uebernommen';
      end if;
    elsif r.art = 'hersteller_neu' then
      if exists (select 1 from public.office_hersteller h where not h.archiviert and lower(btrim(h.firma)) = lower(btrim(v_f->>'firma'))) then
        v_grund := 'gibt_es_schon';
      else
        insert into public.office_hersteller (firma, typ, produkte, kategorien, website, created_by)
        values (v_f->>'firma', v_f->>'typ', v_f->>'produkte',
                coalesce((select array_agg(x) from jsonb_array_elements_text(coalesce(v_f->'kategorien', '[]'::jsonb)) x), '{}'::text[]),
                v_f->>'website', v_uid)
        returning id into v_neu;
        v_grund := 'uebernommen';
      end if;
    else
      select to_jsonb(x) into v_jetzt from public.office_hersteller x where x.id = r.hersteller_id for update;
      if v_jetzt is null or (v_jetzt->>'archiviert')::boolean then
        v_grund := 'ziel_fehlt';
      elsif exists (select 1 from jsonb_object_keys(r.vorher) k where (v_jetzt->k) is distinct from (r.vorher->k)) then
        v_grund := 'ueberholt';
      else
        begin
          update public.office_hersteller x set
            firma = case when v_f ? 'firma' then v_f->>'firma' else x.firma end,
            typ = case when v_f ? 'typ' then v_f->>'typ' else x.typ end,
            produkte = case when v_f ? 'produkte' then v_f->>'produkte' else x.produkte end,
            kategorien = case when v_f ? 'kategorien' then coalesce((select array_agg(y) from jsonb_array_elements_text(v_f->'kategorien') y), '{}'::text[]) else x.kategorien end,
            website = case when v_f ? 'website' then v_f->>'website' else x.website end
           where x.id = r.hersteller_id;
          v_grund := 'uebernommen';
          v_neu := r.hersteller_id;
        exception when unique_violation then
          v_grund := 'gibt_es_schon';
        end;
      end if;
    end if;
    update public.office_muster_vorschlaege
       set status = case when v_grund = 'uebernommen' then 'uebernommen' else 'erledigt' end,
           erledigt_grund = v_grund, erledigt_am = now(), ergebnis_id = case when v_grund = 'uebernommen' then v_neu end
     where id = r.id;
    if v_grund = 'uebernommen' then
      v_ok := v_ok + 1;
      v_ergebnisse := v_ergebnisse || jsonb_build_array(jsonb_build_object('id', r.id, 'art', r.art, 'ergebnis_id', v_neu));
    elsif v_grund = 'ueberholt' then v_ueberholt := v_ueberholt + 1;
    elsif v_grund = 'gibt_es_schon' then v_doppelt := v_doppelt + 1;
    else v_fehlt := v_fehlt + 1;
    end if;
    v_nachrichten := array_append(v_nachrichten, r.nachricht_id);
  end loop;
  perform private.office_muster_vorschlag_nachricht_abschliessen(v_nachrichten);
  return jsonb_build_object('uebernommen', v_ok, 'ueberholt', v_ueberholt, 'gibt_es_schon', v_doppelt, 'ziel_fehlt', v_fehlt, 'ergebnisse', v_ergebnisse);
end
$$;
revoke all on function public.office_muster_vorschlaege_uebernehmen(uuid[]) from public, anon;
grant execute on function public.office_muster_vorschlaege_uebernehmen(uuid[]) to authenticated;

-- Ablehnen: nichts ändert sich; der Assistent sieht die Entscheidung bei seinen Vorabzügen.
create or replace function public.office_muster_vorschlaege_ablehnen(p_ids uuid[])
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  r record;
  v_n integer := 0;
  v_nachrichten uuid[] := '{}';
begin
  if v_uid is null then raise exception 'nicht_angemeldet' using errcode = '42501'; end if;
  if coalesce(cardinality(p_ids), 0) = 0 or cardinality(p_ids) > 100 then raise exception 'ungueltig' using errcode = '22023'; end if;
  for r in select a.id, a.user_id, a.nachricht_id from public.office_muster_vorschlaege a
            where a.id = any(p_ids) and a.status = 'offen' for update of a loop
    if r.user_id <> v_uid then raise exception 'kein_zugriff' using errcode = '42501'; end if;
    update public.office_muster_vorschlaege set status = 'abgelehnt', erledigt_grund = 'abgelehnt', erledigt_am = now() where id = r.id;
    v_n := v_n + 1;
    v_nachrichten := array_append(v_nachrichten, r.nachricht_id);
  end loop;
  perform private.office_muster_vorschlag_nachricht_abschliessen(v_nachrichten);
  return v_n;
end
$$;
revoke all on function public.office_muster_vorschlaege_ablehnen(uuid[]) from public, anon;
grant execute on function public.office_muster_vorschlaege_ablehnen(uuid[]) to authenticated;

commit;
