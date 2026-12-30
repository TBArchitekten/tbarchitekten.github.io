-- Abnahme · Verbundene Apps arbeiten über ihren Konnektor (Migration 20261230093000_office_verbundene_apps.sql).
-- Eine erfundene Person und drei erfundene Apps; alles läuft in einer Transaktion, die am Ende zurückgerollt wird.
-- Geprüft wird vor einer Anfrage, an Dateien und an den Nachrichten: Eine Person kommt durch, auch der Dienst und ein Besucher ohne
-- Anmeldung; eine App nur mit dem Ausweis des Konnektors; der Konnektor des Office in Claude ohne; eine gelöschte, eine unbekannte und
-- eine App, deren Adresse nur so ähnlich heißt, nicht. Den Ausweis kann niemand lesen, der angemeldet ist.
begin;
insert into auth.users(id,aud,role,email,instance_id) values
 ('f9900000-0000-4000-8000-00000000000a','authenticated','authenticated','app-a@example.invalid','00000000-0000-0000-0000-000000000000');
insert into public.office_members(user_id,email,display_name,role,is_active,must_change_password) values
 ('f9900000-0000-4000-8000-00000000000a','app-a@example.invalid','Apps A','member',true,false);
insert into public.office_produkte(id,kategorie,name,created_by) values
 ('f9900000-0000-4000-8000-0000000000e1','sonstiges','Testprodukt Apps','f9900000-0000-4000-8000-00000000000a');
-- Der Anmeldedienst des Prüfstands kennt die Tabelle der Apps vielleicht noch nicht.
do $$ begin
  if to_regclass('auth.oauth_clients') is null then
    create table auth.oauth_clients(id uuid primary key, client_name text, registration_type text, redirect_uris text not null, grant_types text, client_type text, token_endpoint_auth_method text, deleted_at timestamptz);
  end if;
end $$;
do $$
declare v_spalten text; v_werte text; r record;
begin
  -- Pflichtfelder unterscheiden sich je nach Stand des Dienstes; gefüllt wird, was es gibt.
  for r in select * from (values
      ('f9900000-0000-4000-8000-0000000000c1','Assistent im Netz','https://assistent.example/connector/oauth/1',null),
      ('f9900000-0000-4000-8000-0000000000c2','Claude','https://claude.ai/api/mcp/auth_callback',null),
      ('f9900000-0000-4000-8000-0000000000c3','Claude, entfernt','https://claude.ai/api/mcp/auth_callback','2026-01-01'),
      ('f9900000-0000-4000-8000-0000000000c4','Claude, fast','https://claude.ai.example/api, https://claude.ai/api',null),
      ('f9900000-0000-4000-8000-0000000000c5','Claude, zwei Adressen','https://claude.ai/api/mcp/auth_callback,https://claude.com/api/mcp/auth_callback',null)
    ) t(id,name,adresse,weg) loop
    select string_agg(quote_ident(c.column_name),','), string_agg(case c.column_name when 'id' then quote_literal(r.id)||'::uuid' when 'client_name' then quote_literal(r.name)
        when 'redirect_uris' then quote_literal(r.adresse) when 'grant_types' then quote_literal('authorization_code,refresh_token') when 'registration_type' then quote_literal('dynamic')
        when 'client_type' then quote_literal('public') when 'token_endpoint_auth_method' then quote_literal('none') when 'deleted_at' then coalesce(quote_literal(r.weg)||'::timestamptz','null') end,',')
      into v_spalten, v_werte
    from information_schema.columns c where c.table_schema='auth' and c.table_name='oauth_clients'
      and c.column_name in ('id','client_name','redirect_uris','grant_types','registration_type','client_type','token_endpoint_auth_method','deleted_at');
    execute 'insert into auth.oauth_clients('||v_spalten||') values ('||v_werte||')';
  end loop;
end $$;
insert into storage.objects(bucket_id,name,owner,owner_id) values
 ('office-produkte','f9900000-0000-4000-8000-00000000000a/f9900000-0000-4000-8000-0000000000e1/test.pdf','f9900000-0000-4000-8000-00000000000a','f9900000-0000-4000-8000-00000000000a');

do $test$
declare
  r text := ''; n int; v_schein text; k text;
  person constant text := '{"sub":"f9900000-0000-4000-8000-00000000000a","role":"authenticated"%s}';
  erwartet constant text := 'person=ok/1; besucher=ok; dienst=ok; app=PT403/0; app_mit_ausweis=ok/1; app_falscher_ausweis=PT403/0; app_leerer_ausweis=PT403/0; '
    || 'claude=ok/1; claude_zwei=ok/1; claude_entfernt=PT403/0; claude_fast=PT403/0; unbekannt=PT403/0; ausweis_lesen=verweigert; vorgeschaltet=true; ';
  faelle constant jsonb := '[["person",null,null],["app","c1",null],["app_mit_ausweis","c1","echt"],["app_falscher_ausweis","c1","0123456789012345678901234567890123456789012345678901234567890123"],
    ["app_leerer_ausweis","c1",""],["claude","c2",null],["claude_zwei","c5",null],["claude_entfernt","c3",null],["claude_fast","c4",null],["unbekannt","ff",null]]';
  f jsonb; v_app text; teile jsonb := '{}';
begin
  select value into v_schein from public.isabella_runtime_secrets where key='office_muster_konnektor';
  if length(v_schein) <> 64 then raise exception 'Der Ausweis fehlt'; end if;
  for f in select * from jsonb_array_elements(faelle) loop
    v_app := case when f->>1 is null then '' else ',"client_id":"f9900000-0000-4000-8000-0000000000'||(f->>1)||'"' end;
    perform set_config('request.jwt.claims', format(person, v_app), true);
    perform set_config('request.headers', case when f->>2 is null then '{"accept":"*/*"}' else jsonb_build_object('x-office-konnektor', case when f->>2='echt' then v_schein else f->>2 end)::text end, true);
    execute 'set local role authenticated';
    begin perform public.office_vor_anfrage(); k := 'ok'; exception when others then k := sqlstate; end;
    select count(*) into n from storage.objects where bucket_id='office-produkte' and name like 'f9900000-0000-4000-8000-00000000000a/%';
    execute 'reset role';
    teile := teile || jsonb_build_object(f->>0, k||'/'||n);
  end loop;
  -- Ein Besucher ohne Anmeldung und der Dienst: Beide haben keine App, und der Dienst keinen Zugang zum Schema private.
  perform set_config('request.jwt.claims', '{"role":"anon"}', true); perform set_config('request.headers', '', true);
  execute 'set local role anon'; begin perform public.office_vor_anfrage(); k := 'ok'; exception when others then k := sqlstate; end; execute 'reset role'; teile := teile || jsonb_build_object('besucher',k);
  perform set_config('request.jwt.claims', '', true);
  execute 'set local role service_role'; begin perform public.office_vor_anfrage(); k := 'ok'; exception when others then k := sqlstate; end; execute 'reset role'; teile := teile || jsonb_build_object('dienst',k);
  perform set_config('request.jwt.claims', format(person,''), true);
  execute 'set local role authenticated';
  begin select count(*) into n from public.isabella_runtime_secrets where key='office_muster_konnektor'; k := case when n=0 then 'verweigert' else 'ERLAUBT(FEHLER)' end;
  exception when others then k := 'verweigert'; end;
  execute 'reset role';
  foreach v_app in array array['person','besucher','dienst','app','app_mit_ausweis','app_falscher_ausweis','app_leerer_ausweis','claude','claude_zwei','claude_entfernt','claude_fast','unbekannt'] loop
    r := r || v_app || '=' || (teile->>v_app) || '; ';
  end loop;
  r := r || 'ausweis_lesen=' || k || '; vorgeschaltet=' || exists(select 1 from pg_roles where rolname='authenticator' and 'pgrst.db_pre_request=public.office_vor_anfrage' = any(rolconfig)) || '; ';
  -- Was laufend an Browser geht, trägt dieselbe Regel.
  select count(*) into n from pg_publication_tables t where t.pubname='supabase_realtime' and t.schemaname='public' and t.tablename not like 'minds\_%' and t.tablename not like 'isabella\_%'
    and not exists (select 1 from pg_policies p where p.schemaname=t.schemaname and p.tablename=t.tablename and p.policyname='office_app_nur_konnektor' and p.permissive='RESTRICTIVE');
  if n > 0 then raise exception 'Tabellen in supabase_realtime ohne die Regel office_app_nur_konnektor: %', n; end if;
  if r <> erwartet then raise exception 'Verbundene Apps weichen ab: % (erwartet: %)', r, erwartet; end if;
  raise notice 'Verbundene Apps: %', r;
end
$test$;
rollback;
