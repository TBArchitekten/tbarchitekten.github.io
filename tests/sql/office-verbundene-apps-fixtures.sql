-- Zwei erfundene Apps für tests/local/office-verbundene-apps.local.mjs (30.12.2026): ein Assistent im Netz und einer mit der Adresse von
-- Claude, je mit einer Sitzung der Person A aus office-werkzeug-lesen-fixtures.sql. Läuft im CI nur auf der lokalen Datenbank; bleibt stehen.
begin;
-- Der Anmeldedienst erwartet hier Text und Zeit, nie «leer»; von Hand angelegte Personen haben nichts davon.
update auth.users set confirmation_token=coalesce(confirmation_token,''), recovery_token=coalesce(recovery_token,''), email_change=coalesce(email_change,''),
  email_change_token_new=coalesce(email_change_token_new,''), created_at=coalesce(created_at,now()), updated_at=coalesce(updated_at,now())
  where id='a1000000-0000-4000-8000-0000000000a1';
insert into auth.oauth_clients(id,client_name,redirect_uris,grant_types,registration_type,client_type,token_endpoint_auth_method) values
 ('aa000000-0000-4000-8000-0000000000c1','Assistent im Netz','https://assistent.example/connector/oauth/1','authorization_code,refresh_token','dynamic','public','none'),
 ('aa000000-0000-4000-8000-0000000000c2','Claude','https://claude.ai/api/mcp/auth_callback','authorization_code,refresh_token','dynamic','public','none');
insert into auth.sessions(id,user_id,created_at,updated_at,aal,oauth_client_id) values
 ('aa000000-0000-4000-8000-0000000000d1','a1000000-0000-4000-8000-0000000000a1',now(),now(),'aal1','aa000000-0000-4000-8000-0000000000c1'),
 ('aa000000-0000-4000-8000-0000000000d2','a1000000-0000-4000-8000-0000000000a1',now(),now(),'aal1','aa000000-0000-4000-8000-0000000000c2');
commit;
