-- Abnahme · Die Zusammenfassung des älteren Gesprächs wird gespeichert (Migration 20261229213000_office_gespraech_zusammenfassung.sql).
-- Erfundene Personen und Gespräche; alles läuft in einer Transaktion, die am Ende zurückgerollt wird.
-- A und B = Mitglieder, D = kein Office-Mitglied. Geprüft wird mit der Rolle authenticated, also so, wie der Assistent ruft:
--  * A legt die Zusammenfassung ihres Gesprächs ab, zweimal dieselbe ergibt eine; die nächste schließt lückenlos an.
--  * Eine Lücke, ein fremdes Gespräch, eine leere Zusammenfassung und ein Nichtmitglied werden abgewiesen.
--  * Direkt schreiben kann weiterhin niemand; lesen nur die Person selbst.
--  * «Systemstatus» nennt Administratoren, wie viele Antworten und Zusammenfassungen scheiterten, ohne Person.
begin;
insert into auth.users(id,aud,role,email,instance_id) values
 ('a6000000-0000-4000-8000-00000000000a','authenticated','authenticated','gz-a@example.invalid','00000000-0000-0000-0000-000000000000'),
 ('b6000000-0000-4000-8000-00000000000b','authenticated','authenticated','gz-b@example.invalid','00000000-0000-0000-0000-000000000000'),
 ('d6000000-0000-4000-8000-00000000000d','authenticated','authenticated','gz-d@example.invalid','00000000-0000-0000-0000-000000000000');
insert into public.office_members(user_id,email,display_name,role,is_active,must_change_password) values
 ('a6000000-0000-4000-8000-00000000000a','gz-a@example.invalid','GZ Anna','member',true,false),
 ('b6000000-0000-4000-8000-00000000000b','gz-b@example.invalid','GZ Bruno','member',true,false);
insert into public.conversations(id,user_id,app_scope,title) values
 ('c6000000-0000-4000-8000-0000000000c1','a6000000-0000-4000-8000-00000000000a','isabella','Chat'),
 ('c6000000-0000-4000-8000-0000000000c2','d6000000-0000-4000-8000-00000000000d','isabella','Chat');
insert into public.conversation_messages(id,client_key,user_id,conversation_id,role,content,created_at)
 select ('e6000000-0000-4000-8000-0000000000'||lpad(n::text,2,'0'))::uuid,'gz-'||n,'a6000000-0000-4000-8000-00000000000a','c6000000-0000-4000-8000-0000000000c1',case when n%2=1 then 'user' else 'assistant' end,'Nachricht '||n,timestamptz '2026-12-20 08:00:00+00'+n*interval '1 minute' from generate_series(1,6) n;

do $test$
declare
  a uuid := 'a6000000-0000-4000-8000-00000000000a'; k uuid := 'c6000000-0000-4000-8000-0000000000c1'; x jsonb; y jsonb; n int; ok boolean;
  ids uuid[] := array(select ('e6000000-0000-4000-8000-0000000000'||lpad(g::text,2,'0'))::uuid from generate_series(1,6) g);
begin
  execute 'set local role authenticated'; perform set_config('request.jwt.claims', jsonb_build_object('sub',a,'role','authenticated')::text, true);
  x := public.minds_save_memory_checkpoint('isabella',k,ids[1:4],'Besprochen: die Fenster im Erdgeschoss.','["Muster bestellen"]');
  if x->>'summary' <> 'Besprochen: die Fenster im Erdgeschoss.' or (x->>'checkpoint_message_id')::uuid <> ids[4] then raise exception '1 gespeichert: %', x; end if;
  y := public.minds_save_memory_checkpoint('isabella',k,ids[1:4],'Noch einmal dasselbe.');
  if y->>'id' <> x->>'id' or y->>'summary' <> x->>'summary' then raise exception '2 zweimal ist einmal: %', y; end if;
  y := public.minds_save_memory_checkpoint('isabella',k,ids[5:6],'Danach: das Dach.');
  select count(*) into n from public.minds_memory_flushes where conversation_id = k; if n <> 2 then raise exception '3 zwei Zusammenfassungen, nicht %', n; end if;
  select count(*) into n from public.isabella_memories where source = 'compaction_flush' and kind = 'episodic'; if n <> 2 then raise exception '4 auch als Erinnerung: %', n; end if;

  ok := false; begin perform public.minds_save_memory_checkpoint('isabella',k,ids[2:3],'Lücke'); exception when others then ok := sqlerrm like '%contiguous%'; end; if not ok then raise exception '5 eine Lücke darf nicht sein'; end if;
  ok := false; begin perform public.minds_save_memory_checkpoint('isabella',k,ids[1:4],'  '); exception when others then ok := sqlerrm like '%Invalid%'; end; if not ok then raise exception '6 leer'; end if;
  ok := false; begin insert into public.minds_memory_flushes(user_id,agent,conversation_id,checkpoint_message_at,summary) values (a,'isabella',k,now(),'direkt'); exception when insufficient_privilege then ok := true; end; if not ok then raise exception '7 direkt schreiben darf niemand'; end if;
  ok := false; begin insert into public.isabella_memories(user_id,kind,content) values (a,'fact','direkt'); exception when insufficient_privilege then ok := true; end; if not ok then raise exception '8 direkt schreiben darf niemand'; end if;

  perform set_config('request.jwt.claims', '{"sub":"b6000000-0000-4000-8000-00000000000b","role":"authenticated"}', true);
  ok := false; begin perform public.minds_save_memory_checkpoint('isabella',k,ids[1:4],'fremd'); exception when others then ok := sqlerrm like '%not accessible%'; end; if not ok then raise exception '9 fremdes Gespräch'; end if;
  select count(*) into n from public.minds_memory_flushes; if n <> 0 then raise exception '10 fremde Zusammenfassungen sieht niemand'; end if;
  perform set_config('request.jwt.claims', '{"sub":"d6000000-0000-4000-8000-00000000000d","role":"authenticated"}', true);
  ok := false; begin perform public.minds_save_memory_checkpoint('isabella','c6000000-0000-4000-8000-0000000000c2',ids[1:1],'kein Mitglied'); exception when insufficient_privilege then ok := true; end; if not ok then raise exception '11 kein Mitglied'; end if;
  perform set_config('request.jwt.claims', '{}', true); execute 'set local role anon';
  ok := false; begin perform public.minds_save_memory_checkpoint('isabella',k,ids[1:1],'anon'); exception when insufficient_privilege then ok := true; end; if not ok then raise exception '12 ohne Anmeldung'; end if;
  execute 'reset role';

  -- «Systemstatus»: Was in den Gesprächen scheiterte, steht dort als Zahl, nur für Administratoren.
  update public.office_members set role='admin' where user_id='b6000000-0000-4000-8000-00000000000b';
  insert into public.minds_agent_runs(user_id,feature,status) values (a,'isabella_chat','success'),(a,'isabella_chat','success'),(a,'isabella_chat','success'),(a,'isabella_chat','error'),(a,'memory_checkpoint','error');
  perform set_config('request.jwt.claims', '{"sub":"b6000000-0000-4000-8000-00000000000b","role":"authenticated"}', true); execute 'set local role authenticated';
  select e into x from jsonb_array_elements(public.office_systemstatus()->'pruefungen') e where e->>'bereich'='gespraeche';
  if x is null or (x->>'antworten')::int<>4 or (x->>'gescheitert')::int<>1 or (x->>'zusammenfassungen')::int<>1 or x->>'status'<>'warnung' or x::text ~ 'gz-|a6000000' then raise exception '13 Systemstatus: %', x; end if;
  perform set_config('request.jwt.claims', jsonb_build_object('sub',a,'role','authenticated')::text, true);
  ok := false; begin perform public.office_systemstatus(); exception when insufficient_privilege then ok := true; end; if not ok then raise exception '14 nur für Administratoren'; end if;
  execute 'reset role';
end $test$;
rollback;
