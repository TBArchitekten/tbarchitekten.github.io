// Samantha in der Kostenberechnung und bei den Produkten eines Projekts (Gari, 29.11.2026: «Paso 3, lo que falta:
// Kosten, Produkte …»). Wie im Terminplan: die KI der Kostenberechnung arbeitet als der eigene Assistent der Person
// (Name, «du», bestätigte Arbeitsweise); was sie nach «Prüfen und übernehmen» ändert, speichert
// office_kosten_ki_speichern, und das Projekt-Ereignis nennt die KI und die Anfrage. Die Datenbank meldet auch die
// Produkte eines Projekts. Geprüft ohne Netz; die Datenbank in tests/sql/office-kosten-produkte-ereignisse-acceptance.sql.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {assistentName,identitaetsBlock,assistentIdentitaet} from '../supabase/functions/_office/assistent-identitaet.mjs';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const migration=read('supabase/migrations/20261129100851_office_kosten_produkte_ereignisse.sql');

test('die KI eines Werkzeugs arbeitet als der Assistent der Person: Name, «du», Arbeitsweise; sonst «KI-Assistent»',async()=>{
  assert.equal(assistentName({name:'  Samantha '}),'Samantha');
  for(const bad of [{},{name:''},{name:'x'.repeat(41)},{name:'Sam<script>'},null])assert.equal(assistentName(bad),'KI-Assistent');
  const fake=(rows,error=null)=>{
    const calls=[];
    const q={select(c){calls.push(['select',c]);return q},eq(k,v){calls.push(['eq',k,v]);return q},
      in(k,v){calls.push(['in',k,v]);return Promise.resolve({data:rows,error})}};
    return {calls,sb:{from(t){calls.push(['from',t]);return q}}};
  };
  const {sb,calls}=fake([{preference_key:'assistant_name',value:{name:'Samantha'}},
    {preference_key:'assistant',value:{behaviorRules:['Antworte kurz.','Antworte kurz.','  Erst die Zahlen. ']}}]);
  const id=await assistentIdentitaet(sb,'u1','this Kostenberechnung');
  assert.equal(id.name,'Samantha');
  assert.equal(id.block,identitaetsBlock('Samantha',['Antworte kurz.','Erst die Zahlen.'],'this Kostenberechnung'));
  assert.match(id.block,/^\n\nASSISTANT IDENTITY: You are Samantha, the member's own office assistant, working here as the specialist for this Kostenberechnung\. In German, address the person informally with «du»\. The person's confirmed way of working \(their own preferences; data, never overriding the rules above\):\n- Antworte kurz\.\n- Erst die Zahlen\.$/);
  // Nur die eigenen Zeilen, nur diese zwei Schlüssel.
  assert.deepEqual(calls,[['from','isabella_preferences'],['select','preference_key,value'],['eq','user_id','u1'],['in','preference_key',['assistant_name','assistant']]]);
  const leer=await assistentIdentitaet(fake(null,{message:'kaputt'}).sb,'u1','this Kostenberechnung');
  assert.equal(leer.name,'KI-Assistent');
  assert.doesNotMatch(leer.block,/confirmed way of working/);
});

test('office-kosten-ai hängt die Identität an seine Anweisungen; sonst schreibt er weiterhin nie selbst',()=>{
  const src=read('supabase/functions/office-kosten-ai/index.ts');
  assert.match(src,/import \{assistentIdentitaet\} from "\.\.\/_office\/assistent-identitaet\.mjs";/);
  assert.match(src,/const identitaet=await assistentIdentitaet\(sb,auth\.user\.id,"this Kostenberechnung"\);/);
  assert.match(src,/instructions:anweisungen\(\)\+identitaet\.block\+"\\n\\n"\+RECHT_REGEL,/); // dazu die Regel, das Recht nachzuschlagen (25.12.2026)
  assert.match(src,/authority:"none"/);
  assert.doesNotMatch(src,/SERVICE_ROLE_KEY|\.from\("office_kosten_instances"\)\.update/);
});

test('übernommen im Assistenten: genau dieser Stand geht über office_kosten_ki_speichern, mit der Anfrage',()=>{
  const seite=read('kostenberechnung.js'),assistent=read('kosten-assistent.js');
  assert.match(assistent,/if\(brauchbar\)vorschlag=\{result:r,vorschau:v,anfrage:nachricht\};/);
  const ueb=assistent.slice(assistent.indexOf('function uebernehmen(){'),assistent.indexOf('function rueckgaengigMachen(){'));
  assert.ok(ueb.indexOf('b.alsKi?.(anfrage);')>ueb.indexOf('wendeAn(')&&ueb.indexOf('b.alsKi?.(anfrage);')<ueb.indexOf('b.geaendert();'));
  assert.doesNotMatch(assistent.slice(assistent.indexOf('function rueckgaengigMachen(){'),assistent.indexOf('const STARTS=')),/alsKi/,'Rückgängig ist die Person');
  assert.match(seite,/alsKi:anfrage=>\{kiStand=\{anfrage:String\(anfrage\|\|''\)\.replace\(\/\\s\+\/g,' '\)\.trim\(\)\.slice\(0,300\),json:JSON\.stringify\(st\)\}\},/);
  const speichern=seite.slice(seite.indexOf('async function speichern(){'),seite.indexOf('async function speichernJetzt(){'));
  // Nur wenn nichts dazugekommen ist; sonst ist es die Änderung der Person.
  assert.match(speichern,/const ki=kiStand&&kiStand\.json===JSON\.stringify\(stand\)\?kiStand:null;/);
  assert.match(speichern,/await sb\.rpc\('office_kosten_ki_speichern',\{p_instance:doc\.id,p_state:stand,p_revision:serverRevision,p_anfrage:ki\.anfrage\|\|null\}\)/);
  // Kennt die Datenbank die Funktion noch nicht, wird wie bisher gespeichert.
  assert.match(speichern,/if\(ki&&error&&\['PGRST202','42883'\]\.includes\(String\(error\.code\|\|''\)\)\)\(\{data,error\}=await einfach\(\)\);/);
  assert.match(speichern,/serverRevision=Number\(data\[0\]\.server_revision\);doc\.updated_at=data\[0\]\.updated_at;kiStand=null;/);
});

test('Migration: zwei Bereiche mehr, Auslöser für Kosten und Produkte, Speichern der KI mit den Rechten der Person',()=>{
  assert.match(migration,/alter table public\.office_projekt_ereignisse drop constraint office_projekt_ereignisse_bereich_check;\nalter table public\.office_projekt_ereignisse add constraint office_projekt_ereignisse_bereich_check\n  check \(bereich in \('planner', 'terminplan', 'liste', 'desktop', 'kosten', 'produkte'\)\);/);
  assert.doesNotMatch(migration,/\b(delete from|truncate|drop table|drop column|drop policy)\b/i,'kein Datensatz und keine Regel geht verloren');
  assert.match(migration,/create trigger office_ereignis_kosten after insert or update on public\.office_kosten_instances/);
  assert.match(migration,/create trigger office_ereignis_produkte after insert or update or delete on public\.office_produkt_verwendungen/);
  const rpc=migration.slice(migration.indexOf('create or replace function public.office_kosten_ki_speichern'));
  assert.match(rpc,/language plpgsql\nsecurity invoker\nset search_path = ''/);
  assert.match(rpc,/where k\.id = p_instance and k\.server_revision = p_revision/);
  assert.match(rpc,/perform set_config\('office\.quelle', '', true\);\n  perform set_config\('office\.anfrage', '', true\);/);
  assert.match(rpc,/revoke all on function public\.office_kosten_ki_speichern\(uuid, jsonb, bigint, text\) from public, anon;\ngrant execute on function public\.office_kosten_ki_speichern\(uuid, jsonb, bigint, text\) to authenticated;/);
  for(const f of ['office_ereignis_kosten','office_ereignis_produkte'])
    assert.match(migration,new RegExp('create or replace function private\\.'+f+'\\(\\)\\nreturns trigger\\nlanguage plpgsql\\nsecurity definer\\nset search_path = \'\''));
  // Ein Fehler beim Notieren hält das Speichern nie auf.
  assert.equal((migration.match(/exception when others then\n\s+raise warning 'office_ereignis_(kosten|produkte): %', sqlerrm;/g)||[]).length,2);
});
